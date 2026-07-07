import { trigger, transition, style, query, animate, group } from '@angular/animations';

export const routeFadeSlide = trigger('routeFadeSlide', [
  transition('* <=> *', [
    query(':enter, :leave', [
      style({ position: 'absolute', width: '100%' })
    ], { optional: true }),
    query(':enter', [
      style({ opacity: 0, transform: 'translateY(24px) scale(0.98)' })
    ], { optional: true }),
    group([
      query(':leave', [
        animate('220ms cubic-bezier(0.34, 1.56, 0.64, 1)', style({ opacity: 0, transform: 'translateY(-12px)' }))
      ], { optional: true }),
      query(':enter', [
        animate('380ms cubic-bezier(0.34, 1.56, 0.64, 1)', style({ opacity: 1, transform: 'translateY(0) scale(1)' }))
      ], { optional: true }),
    ]),
  ])
]);