import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { MovementList } from './movement-list';
import { environment } from '../../../environments/environment';

describe('Movement lists', () => {
  let http: HttpTestingController;
  const base = `${environment.apiBaseUrl}/api/incomes`;
  beforeEach(() => {
    TestBed.configureTestingModule({imports: [MovementList], providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
      {provide: ActivatedRoute, useValue: {snapshot: {data: {kind: 'incomes'}}}}]});
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('loads server pagination, applies filters and cancels stale requests', () => {
    const fixture = TestBed.createComponent(MovementList);
    const first = http.expectOne(r => r.url === `${base}/search`);
    expect(first.request.params.get('order')).toBe('newest');
    fixture.componentInstance['filters'].setValue({month: '2026-10', query: '25,50', order: 'oldest'});
    fixture.componentInstance['reload']();
    expect(first.cancelled).toBe(true);
    const filtered = http.expectOne(r => r.url === `${base}/search`);
    expect(filtered.request.params.get('month')).toBe('2026-10');
    expect(filtered.request.params.get('query')).toBe('25,50');
    filtered.flush({content: [], number: 0, size: 10, totalElements: 0, totalPages: 0});
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Nessun movimento trovato');
  });
  it('pages with submitted filters until a new search or reset starts at page zero', () => {
    const list = TestBed.createComponent(MovementList).componentInstance;
    const applied = {month: '2026-01', query: 'rent', order: 'oldest'};
    const draft = {month: '2026-02', query: 'salary', order: 'newest'};
    const check = (page: number, filters: typeof applied) => {
      const search = http.expectOne(r => r.url === `${base}/search`);
      expect(search.request.params.get('page')).toBe(String(page));
      for (const [key, value] of Object.entries(filters)) {
        expect(search.request.params.get(key)).toBe(value);
      }
      search.flush({content: [], number: page, size: 10, totalElements: 25, totalPages: 3});
    };
    const defaults = {month: '', query: '', order: 'newest'};
    check(0, defaults);
    list['filters'].setValue(applied);
    list['reload']();
    check(0, applied);
    list['filters'].setValue(draft);
    list['reload'](1);
    check(1, applied);
    list['reload'](0);
    check(0, applied);
    list['reload']();
    check(0, draft);
    list['reset']();
    check(0, defaults);
  });
  it('refreshes after saving and deleting even when the draft query is invalid', () => {
    const list = TestBed.createComponent(MovementList).componentInstance;
    const item = {id: 7, title: 'Stipendio', amount: 1200, category: 'salary', description: null, date: '2025-01-01'};
    const page = {content: [item], number: 0, size: 10, totalElements: 1, totalPages: 1};
    const search = () => http.expectOne(r => r.url === `${base}/search` && r.params.get('query') === 'salary');
    http.expectOne(r => r.url === `${base}/search`).flush(page);
    list['filters'].patchValue({query: 'salary'});
    list['reload']();
    search().flush(page);
    list['filters'].patchValue({query: 'x'.repeat(101)});
    list['reload']();
    http.expectNone(r => r.url === `${base}/search`);
    list['edit'](item);
    list['save']();
    http.expectOne({method: 'PUT', url: `${base}/7`}).flush(item);
    search().flush(page);
    list['remove'](7);
    http.expectOne({method: 'DELETE', url: `${base}/7`}).flush({});
    search().flush({...page, content: [], totalElements: 0});
  });
  it('keeps edits after server failure and reloads after successful deletion', () => {
    const fixture = TestBed.createComponent(MovementList);
    const item = {id: 7, title: 'Stipendio', amount: 1200, category: 'salary', description: null, date: '2026-01-01'};
    http.expectOne(r => r.url === `${base}/search`).flush({content: [item], number: 0, size: 10, totalElements: 1, totalPages: 1});
    fixture.componentInstance['edit'](item);
    fixture.componentInstance['save']();
    http.expectOne(`${base}/7`).flush({}, {status: 500, statusText: 'Error'});
    expect(fixture.componentInstance['editing']()?.id).toBe(7);
    expect(fixture.componentInstance['busy']()).toBe(false);
    fixture.componentInstance['remove'](7);
    const deleted = http.expectOne(`${base}/7`);
    expect(deleted.request.method).toBe('DELETE'); deleted.flush({});
    http.expectOne(r => r.url === `${base}/search`).flush({content: [], number: 0, size: 10, totalElements: 0, totalPages: 0});
    expect(fixture.componentInstance['result']()?.totalElements).toBe(0);
  });
  it('keeps the latest skeleton active through cancellation, error and retry', () => {
    const fixture = TestBed.createComponent(MovementList);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-movement-skeleton')).toBeTruthy();
    const first = http.expectOne(r => r.url === `${base}/search`);
    fixture.componentInstance['reload']();
    expect(first.cancelled).toBe(true);
    expect(fixture.componentInstance['loading']()).toBe(true);
    const second = http.expectOne(r => r.url === `${base}/search`);
    second.flush({}, {status: 503, statusText: 'Unavailable'});
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-movement-skeleton')).toBeNull();
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain('Caricamento non riuscito');
    fixture.componentInstance['reload']();
    http.expectOne(r => r.url === `${base}/search`).flush({content: [], number: 0, totalElements: 0, totalPages: 0});
    fixture.detectChanges();
    expect(fixture.componentInstance['loading']()).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Nessun movimento trovato');
  });

  it('shows the save spinner, prevents duplicate writes and releases it on failure', () => {
    const fixture = TestBed.createComponent(MovementList);
    const item = {id: 7, title: 'Stipendio', amount: 1200, category: 'salary', description: null, date: '2026-01-01'};
    http.expectOne(r => r.url === `${base}/search`).flush({content: [item], number: 0, totalElements: 1, totalPages: 1});
    fixture.componentInstance['edit'](item);
    fixture.componentInstance['save']();
    fixture.componentInstance['save']();
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('.edit-form button[type="submit"]') as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(button.querySelector('.p-button-loading-icon')).toBeTruthy();
    http.expectOne(`${base}/7`).flush({}, {status: 500, statusText: 'Error'});
    fixture.detectChanges();
    expect(button.disabled).toBe(false);
    expect(button.querySelector('.p-button-loading-icon')).toBeNull();
    expect(fixture.componentInstance['editing']()?.id).toBe(7);
  });

});
