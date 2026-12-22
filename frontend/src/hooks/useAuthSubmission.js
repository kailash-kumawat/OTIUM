import { useState } from "react";

const idle = { loading: false, error: "", success: "" };

export default function useAuthSubmission() {
  const [state, setState] = useState(idle);

  const showError = (error) => setState({ ...idle, error });

  const submit = async (request, onSuccess) => {
    setState({ ...idle, loading: true });
    try {
      const response = await request();
      const success = onSuccess(response);
      setState({ ...idle, success });
    } catch (error) {
      showError(error.message);
    }
  };

  return { ...state, showError, submit };
}
