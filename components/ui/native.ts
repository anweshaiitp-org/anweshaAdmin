/** Changes a hidden field as if a person had: React and the forms around it get the usual change event. */
export const changeNative = (element: HTMLSelectElement | HTMLInputElement, value: string) => {
  const kind = element instanceof HTMLSelectElement ? HTMLSelectElement : HTMLInputElement;
  Object.getOwnPropertyDescriptor(kind.prototype, 'value')?.set?.call(element, value);
  element.dispatchEvent(new Event(element instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
};
