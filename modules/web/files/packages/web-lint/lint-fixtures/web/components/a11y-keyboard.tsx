// accessibility.md §2: each element breaks one keyboard or focus rule
type KeyboardProps = { open: () => void };

export function Keyboard({ open }: KeyboardProps) {
  return (
    <section>
      <div role="button" tabIndex={0} onClick={open}>
        Open
      </div>
      <span onMouseOver={open}>Hover</span>
      <span role="button" onClick={open} onKeyDown={open}>
        Act
      </span>
      <li onClick={open} onKeyDown={open}>
        Item
      </li>
      <div onClick={open} onKeyDown={open}>
        Static
      </div>
      <p tabIndex={0}>Text</p>
      <button type="button" tabIndex={3}>
        Next
      </button>
      <button type="button" accessKey="s">
        Save
      </button>
      <input aria-label="Search" autoFocus />
      <div aria-activedescendant="option-1" />
    </section>
  );
}
