export const appendNote = (element: { insertAdjacentHTML: (position: string, html: string) => void }, html: string) => {
  element.insertAdjacentHTML('beforeend', html);
};
