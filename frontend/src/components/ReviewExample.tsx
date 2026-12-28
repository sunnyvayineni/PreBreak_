import React from 'react';

const Line: React.FC<{ n: number; children: React.ReactNode; kind?: 'old' | 'new' | 'bad' }> = ({ n, children, kind }) => (
  <span className={`flex ${kind === 'old' ? 'text-body' : ''} ${kind === 'bad' ? 'bg-crack/[0.07]' : ''}`}>
    <span aria-hidden className="w-11 shrink-0 select-none pr-4 text-right text-faint">
      {n}
    </span>
    <span aria-hidden className="w-4 shrink-0 select-none text-faint">
      {kind === 'old' ? '-' : kind === 'new' ? '+' : ''}
    </span>
    <span className="whitespace-pre pr-5">{children}</span>
  </span>
);

/** A real review of the demo shop: the edit in one file, and the line it breaks in another. */
export const ReviewExample = () => (
  <figure className="min-w-0 overflow-hidden rounded-xl border border-line bg-sheet text-left text-body shadow-[0_24px_48px_-20px_rgb(4_24_30/0.45)]">
    <div
      role="region"
      tabIndex={0}
      aria-label="Example: a change and the line it breaks"
      className="overflow-x-auto py-4 font-mono text-[13px] leading-7 text-ink"
    >
      <p className="px-5 pb-1 font-sans text-sm text-faint">
        You change <strong className="text-ink">OrderService.java</strong>
      </p>
      <Line n={62} kind="old">
        public Order getOrderById(Long orderId) {'{'}
      </Line>
      <Line n={62} kind="new">
        public Order getOrderById(Long orderId<mark className="marker rounded-sm px-0.5">, Long userId</mark>) {'{'}
      </Line>
      <Line n={63}>{'    return orderRepository.findById(orderId).orElse(null);'}</Line>
      <p className="mt-4 border-t border-line px-5 pb-1 pt-4 font-sans text-sm text-faint">
        This breaks in <strong className="text-crack">OrderController.java</strong>
      </p>
      <Line n={32}>public ResponseEntity&lt;Order&gt; getOrder(@PathVariable Long orderId) {'{'}</Line>
      <Line n={33} kind="bad">
        {'    Order order = '}
        <span className="squiggle">orderService.getOrderById(orderId)</span>;
      </Line>
    </div>
    <figcaption className="border-t border-line px-5 py-3.5 text-sm">
      Line 33 still passes one value where two are needed now. Two endpoints and the checkout button are affected, and{' '}
      <span className="whitespace-nowrap">OrderServiceTest</span> covers the change.
    </figcaption>
  </figure>
);
