// accessibility.md §3: a label tied to no field, and an autocomplete token that does not exist
export function Form() {
  return (
    <form>
      <label>Email</label>
      <input type="email" aria-label="Email" autoComplete="mail" />
    </form>
  );
}
