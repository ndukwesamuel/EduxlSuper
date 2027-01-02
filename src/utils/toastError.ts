import { showToast } from "../store/toastSlice";

export function toastError(label: string, error?: any): void {
  const detail =
    error?.response?.data?.message ?? error?.message ?? (typeof error === "string" ? error : "");
  // Required lazily: the store imports modules that report errors through here.
  const { store } = require("../store/store");
  store.dispatch(showToast({ message: detail ? `${label}: ${detail}` : label, variant: "error" }));
}
