import { useState } from "react";
import { useSelector } from "react-redux";
import * as Yup from "yup";

import AppInput from "../../components/form/AppInput";
import Button from "../../components/form/Button";
import Form from "../../components/form/Form";
import ErrorMessage from "../../components/form/ErrorMessage";
import { Spinner } from "../../components/theme/Loader";
import { Toast } from "../../components/theme/Toast";
import { useTranslation } from "../../utils/useTranslation";
import { createMassApp } from "../../app/features/massapp";

export const AddMassApp = ({
  setAddModal,
  dispatch,
  setReload,
  categoryId,
  setIsLoading: setModalLoading,
}) => {
  const { user } = useSelector((state) => state.user);
  const { token } = useSelector((state) => state.auth);
  const { t } = useTranslation();

  const [isLoading, setIsLoading] = useState(false);

  const handleAddMassApp = async (data, { resetForm }) => {
    setIsLoading(true);
    setModalLoading?.(true);
    try {
      const payload = {
        ...data,
        app_category_id: categoryId,
        user_id: user?.id,
      };

      const result = await dispatch(
        createMassApp({ token, payload })
      ).unwrap();

      if (result?.statusCode === 201 || result?.id) {
        Toast("success", t("massAppUploadedSuccessfully") || "App added successfully!");
        setReload((prev) => !prev);
        setAddModal(false);
        resetForm();
      }
    } catch (error) {
      console.error("Upload Error:", error);
      Toast("error", error?.message || t("errorUploadingMassApp") || "Error adding app");
    } finally {
      setIsLoading(false);
      setModalLoading?.(false);
    }
  };

  return (
    <Form
      initialValues={{
        name: "",
        link: "",
      }}
      validationSchema={Yup.object().shape({
        name: Yup.string().required(t("nameRequired") || "Name is required"),
        link: Yup.string().required(t("required") || "Link is required"),
      })}
      onSubmit={handleAddMassApp}
    >
      {({ values, handleChange }) => (
        <div className="flex flex-col gap-4">
          <div>
            <AppInput
              label={t("name") || "Name"}
              name="name"
              value={values.name}
              onChange={handleChange}
              placeholder={t("enterName") || "Enter name"}
            />
            <ErrorMessage name="name" />
          </div>
          <div>
            <AppInput
              label={t("link") || "Link"}
              name="link"
              value={values.link}
              onChange={handleChange}
              placeholder="https://example.com"
            />
            <ErrorMessage name="link" />
          </div>
          <Button
            type="submit"
            disabled={isLoading}
            className="mt-4"
          >
            {isLoading ? <Spinner /> : t("addMassApp") || "+ Add App"}
          </Button>
        </div>
      )}
    </Form>
  );
};
