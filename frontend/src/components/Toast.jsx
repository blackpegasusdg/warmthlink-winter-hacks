import { createContext, useCallback, useContext, useState } from 'react';
const T = createContext(() => {});
export const useToast = () => useContext(T);
export function ToastProvider({ children }) {
  const [msg, setMsg] = useState(null);
  const show = useCallback((text, bad = false) => { setMsg({ text, bad }); setTimeout(() => setMsg(null), 4000); }, []);
  return <T.Provider value={show}>{children}{msg && <div className={`toast ${msg.bad ? 'bad' : ''}`} role="status">{msg.text}</div>}</T.Provider>;
}
