interface Props {
  options: { id: string; name: string }[];
  picked: string[];
  onToggle: (id: string) => void;
}

/** A row of buttons that can each be switched on and off. */
export const Chips = ({ options, picked, onToggle }: Props) => (
  <div className="chips">
    {options.map(({ id, name }) => (
      <button type="button" key={id} className="chip" aria-pressed={picked.includes(id)} onClick={() => onToggle(id)}>
        {name}
      </button>
    ))}
  </div>
);
