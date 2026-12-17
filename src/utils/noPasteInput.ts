import { TextInputProps } from "react-native";

// Typing adds one character at a time, so a bigger jump is treated as a paste
export const preventPaste = (next: string, previous: string): string =>
  next.length - previous.length > 1 ? previous : next;

// Spread onto a TextInput to hide the paste menu and turn off suggestions
export const noPasteProps: TextInputProps = {
  contextMenuHidden: true,
  autoCorrect: false,
  spellCheck: false,
  autoComplete: "off",
  importantForAutofill: "no",
};