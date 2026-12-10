interface Props {
  active: string;
  onChange: (tab: string) => void;
}

const TABS = ['Lançar NF', 'Em Breve'];

export function Tabs({ active, onChange }: Props) {
  return (
    <nav className="flex shrink-0 gap-2 border-b border-line px-4">
      {TABS.map((tab) => (
        <button
          key={tab}
          onClick={() => onChange(tab)}
          className={`-mb-px border-b-2 px-4 py-3 text-sm transition-colors duration-200 ${
            active === tab ? 'border-danger font-semibold text-fg' : 'border-transparent text-muted hover:text-fg'
          }`}
        >
          {tab}
        </button>
      ))}
    </nav>
  );
}
