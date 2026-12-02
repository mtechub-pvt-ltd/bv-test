import React, { Fragment, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import router from "./routes";
import { Spinner } from "../components/theme/Loader";

const PageFallback = () => (
  <div className="flex justify-center items-center min-h-[60vh] w-full">
    <Spinner size="xl" />
  </div>
);

const Router = () => {
  return (
    <Fragment>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          {router.map((route, i) => (
            <Route key={i} path={route.path} element={route.element} />
          ))}
        </Routes>
      </Suspense>
    </Fragment>
  );
};

export default Router;
