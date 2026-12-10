import {
  KeyboardAvoidingView as BaseKeyboardAvoidingView,
  type KeyboardAvoidingViewProps,
} from "react-native-keyboard-controller";

export default function KeyboardAvoidingView({
  behavior = "padding",
  automaticOffset = true,
  ...props
}: KeyboardAvoidingViewProps) {
  return (
    <BaseKeyboardAvoidingView
      behavior={behavior}
      automaticOffset={automaticOffset}
      {...props}
    />
  );
}
