import "@/styles/globals.css";
import { Provider, useDispatch } from "react-redux";
import { store } from "@/config/redux/store";
import { useEffect } from "react";
import { setTokenIsThere } from "@/config/redux/reducer/authReducer";

function AppContent({ Component, pageProps }) {
  const dispatch = useDispatch();

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (token) {
      dispatch(setTokenIsThere());
    }
  }, [dispatch]);

  return <Component {...pageProps} />;
}

export default function App({ Component, pageProps }) {
  return (
    <Provider store={store}>
      <AppContent Component={Component} pageProps={pageProps} />
    </Provider>
  );
}