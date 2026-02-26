import { createBrowserRouter } from "react-router";
import { Layout } from "./components/Layout";
import { Dashboard } from "./pages/Dashboard";
import { HotList } from "./pages/HotList";
import { Tools } from "./pages/Tools";
import { Entertainment } from "./pages/Entertainment";
import { Settings } from "./pages/Settings";
import { NotFound } from "./pages/NotFound";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, Component: Dashboard },
      { path: "hotlist", Component: HotList },
      { path: "tools", Component: Tools },
      { path: "entertainment", Component: Entertainment },
      { path: "settings", Component: Settings },
      { path: "*", Component: NotFound },
    ],
  },
], {
  basename: import.meta.env.BASE_URL,
});
