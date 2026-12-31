import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { MovementList } from './movement-list';
import { environment } from '../../../environments/environment';

// Maintainer-owned acceptance policy: test the UI controls and HTTP contract, not implementation details.
for (const kind of ['expenses', 'incomes'] as const) {
  describe('Maintainer paging policy: ' + kind, () => {
    let http: HttpTestingController;
    const url = `${environment.apiBaseUrl}/api/${kind}/search`;
    beforeEach(() => {
      TestBed.configureTestingModule({
        imports: [MovementList],
        providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
          { provide: ActivatedRoute, useValue: { snapshot: { data: { kind } } } }],
      });
      http = TestBed.inject(HttpTestingController);
    });
    afterEach(() => http.verify());

    it('uses the submitted search for both paging directions until Apply or Reset', () => {
      const fixture = TestBed.createComponent(MovementList);
      const root = fixture.nativeElement as HTMLElement;
      const response = (page: number, query: string, month = '', order = 'newest') => {
        const request = http.expectOne(r => r.url === url);
        expect(request.request.method).toBe('GET');
        expect(request.request.params.get('page')).toBe(String(page));
        expect(request.request.params.get('size')).toBe('10');
        expect(request.request.params.get('query')).toBe(query);
        expect(request.request.params.get('month')).toBe(month);
        expect(request.request.params.get('order')).toBe(order);
        request.flush({ content: [], number: page, size: 10, totalElements: 21, totalPages: 3 });
        fixture.detectChanges();
      };
      const click = (label: string) => {
        const button = Array.from(root.querySelectorAll<HTMLButtonElement>('button'))
          .find(b => b.textContent?.trim() === label);
        expect(button).toBeTruthy();
        expect(button!.disabled).toBe(false);
        button!.click();
      };
      const submit = () => {
        root.querySelector('form.filters')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      };

      response(0, '');
      fixture.componentInstance['filters'].setValue({ query: 'prima', month: '2026-01', order: 'oldest' });
      fixture.detectChanges();
      submit();
      response(0, 'prima', '2026-01', 'oldest');

      fixture.componentInstance['filters'].setValue({ query: 'seconda', month: '2026-02', order: 'newest' });
      fixture.detectChanges();
      http.expectNone(r => r.url === url);
      click('Successiva');
      response(1, 'prima', '2026-01', 'oldest');

      fixture.componentInstance['filters'].patchValue({ query: 'x'.repeat(101) });
      fixture.detectChanges();
      click('Precedente');
      response(0, 'prima', '2026-01', 'oldest');

      fixture.componentInstance['filters'].patchValue({ query: 'seconda' });
      fixture.detectChanges();
      submit();
      response(0, 'seconda', '2026-02', 'newest');
      click('Azzera');
      response(0, '');
    });
  });
}
