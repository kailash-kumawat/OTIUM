import { useRef, useState } from "react";

const idle = { loading: false, error: "", success: "" };

export default function useAuthSubmission() {
  const [state, setState] = useState(idle);
  const submitting = useRef(false);

  const showError = (error) => setState({ ...idle, error });

  const submit = async (request, onSuccess) => {
    if (submitting.current) return;
    submitting.current = true;
    setState({ ...idle, loading: true });
    try {
      const response = await request();
      const success = onSuccess(response);
      setState({ ...idle, success });
    } catch (error) {
      showError(error.message);
    } finally {
      submitting.current = false;
    }
  };

  return { ...state, showError, submit };
}
