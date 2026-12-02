import React, { useEffect, useState } from "react";
import { useTranslation } from "../utils/useTranslation";
import { getPolicy } from "../services/policy";
import { Spinner } from "../components/theme/Loader";

const PrivacyPolicy = () => {
  const { t } = useTranslation();
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPolicy = async () => {
      try {
        const response = await getPolicy();
        const policyContent = Array.isArray(response?.data)
          ? response?.data[0]?.content
          : response?.data?.content;
        setContent(policyContent || "");
      } catch (error) {
        console.error("Error fetching policy:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchPolicy();
  }, []);

  return (
    <div className="mx-4 my-6">
      <div className="mt-4 leading-7 space-y-4">
        {loading ? (
          <div className="flex justify-center p-8">
            <Spinner />
          </div>
        ) : content ? (
          <div dangerouslySetInnerHTML={{ __html: content }} />
        ) : (
          <p className="text-gray-400">{t("noPolicyFound") || "No privacy policy found."}</p>
        )}
      </div>
    </div>
  );
};

export default PrivacyPolicy;
