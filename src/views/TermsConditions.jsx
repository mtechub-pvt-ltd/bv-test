import React, { useEffect, useState } from "react";
import { useTranslation } from "../utils/useTranslation";
import { getTerms } from "../services/terms";

const TermsConditions = () => {
  const { t } = useTranslation();
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTerms = async () => {
      try {
        const response = await getTerms();
        const termsContent = Array.isArray(response?.data)
          ? response?.data[0]?.content
          : response?.data?.content;
        setContent(termsContent || "");
      } catch (error) {
        console.error("Error fetching terms:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchTerms();
  }, []);

  return (
    <div className="mx-4 my-6">
      <div className="mt-4 leading-7 space-y-4">
        {loading ? (
          <p>Loading...</p>
        ) : content ? (
          <div dangerouslySetInnerHTML={{ __html: content }} />
        ) : (
          <p>No terms and conditions found.</p>
        )}
      </div>
    </div>
  );
};

export default TermsConditions;
