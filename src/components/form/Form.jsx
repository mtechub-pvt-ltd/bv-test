import React from "react";
import { Formik } from "formik";

const Form = ({ children, initialValues, validationSchema, onSubmit, enableReinitialize = false }) => {
  return (
    <Formik
      enableReinitialize={enableReinitialize}
      initialValues={initialValues}
      validationSchema={validationSchema}
      onSubmit={onSubmit}
    >
      {(props) => (
        <form onSubmit={props.handleSubmit} noValidate>
          {children(props)}
        </form>
      )}
    </Formik>
  );
};

export default Form;
