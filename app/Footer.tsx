import mark from './bacchus.png';

type Props = {
  operatedBy: string;
  contact: string;
};

export default function Footer(props: Props) {
  return (
    <footer className="flex-none border-t border-black/10 dark:border-white/15">
      <div className="max-w-5xl mx-auto px-4 py-6 flex flex-col items-center gap-2 text-sm text-dimmed">
        <a
          className="inline-flex flex-row items-center gap-2 text-base text-black dark:text-white"
          href="https://bacchus.snucse.org"
          target="_blank"
          rel="noreferrer"
        >
          <span className="flex rounded-md bg-white p-1">
            {/* next/image writes an inline style attribute, which the style-src policy refuses. */}
            {/* oxlint-disable-next-line nextjs/no-img-element */}
            <img src={mark.src} alt="" width={28} height={28} />
          </span>
          <b>Bacchus</b>
        </a>
        <p className="text-center">{props.operatedBy}</p>
        <a className="hover:underline" href="mailto:contact@bacchus.snucse.org">
          {props.contact} contact@bacchus.snucse.org
        </a>
      </div>
    </footer>
  );
}
