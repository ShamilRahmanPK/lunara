import { IconBox, IconChat, IconRupee, IconSpark } from './Icons';

const ITEMS = [
  { Icon: IconChat, title: 'Chat before you buy', text: 'Ask us anything on WhatsApp' },
  { Icon: IconRupee, title: 'Pay by UPI or bank', text: 'Details shared in the chat' },
  { Icon: IconBox, title: 'Posted by India Post', text: 'Tracking number on WhatsApp' },
  { Icon: IconSpark, title: 'Anti-tarnish pieces', text: 'Marked clearly on each item' },
];

export function TrustStrip() {
  return (
    <div className="border-b border-mist bg-surface">
      <ul className="mx-auto grid max-w-6xl grid-cols-2 gap-y-6 px-6 py-7 md:grid-cols-4 md:divide-x md:divide-mist">
        {ITEMS.map(({ Icon, title, text }) => (
          <li key={title} className="flex items-start gap-3 md:px-6 md:first:pl-0">
            <Icon className="mt-0.5 h-6 w-6 shrink-0 text-accent-deep" />
            <span>
              <span className="block text-[15px] leading-snug">{title}</span>
              <span className="block text-[13px] leading-snug text-ink/60">{text}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
