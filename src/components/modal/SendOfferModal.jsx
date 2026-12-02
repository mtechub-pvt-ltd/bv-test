import React, { useState } from "react";
import { useTranslation } from "../../utils/useTranslation";
import Modal from "../modal/Modal";
import AppInput from "../form/AppInput";
import Button from "../form/Button";
import * as Yup from "yup";
import Form from "../form/Form";
import ErrorMessage from "../form/ErrorMessage";

const SendOfferModal = ({ isOpen, onClose, onSubmit, isLoading, itemPrice }) => {
    const { t } = useTranslation();

    const validationSchema = Yup.object().shape({
        price: Yup.string()
            .required(t("priceRequired") || "Price is required")
            .matches(/^\d+$/, t("onlyNumbersAllowed") || "Only numbers are allowed")
            .test("positive", t("pricePositive") || "Price must be greater than 0", (val) => Number(val) > 0),
    });

    const handleSubmit = (values, { resetForm }) => {
        onSubmit({ ...values, price: Number(values.price) });
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t("sendOffer")}
        >
            <Form
                initialValues={{
                    price: itemPrice ? String(itemPrice) : "",
                }}
                validationSchema={validationSchema}
                onSubmit={handleSubmit}
            >
                {({ values, setFieldValue, handleSubmit: formSubmit }) => (
                    <div className="flex flex-col gap-4">
                        <AppInput
                            type="text"
                            inputMode="numeric"
                            label={t("offerPrice")}
                            placeholder={t("enterPrice")}
                            name="price"
                            value={values.price}
                            onChange={(e) => {
                                // Strip everything that is not a digit
                                const numericOnly = e.target.value.replace(/[^0-9]/g, "");
                                setFieldValue("price", numericOnly);
                            }}
                        />
                        <ErrorMessage name="price" />

                        <div className="flex justify-end gap-3 mt-4">
                            <Button
                                type="button"
                                title={t("cancel")}
                                onClick={onClose}
                                variant="secondary"
                                className="bg-gray-200 text-gray-800 hover:bg-gray-300"
                            />
                            <Button
                                type="button"
                                title={t("send")}
                                onClick={formSubmit}
                                isLoading={isLoading}
                            />
                        </div>
                    </div>
                )}
            </Form>
        </Modal>
    );
};

export default SendOfferModal;
