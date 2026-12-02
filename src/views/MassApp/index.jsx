import React, { Fragment, useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import { client } from "../../configs/client";
import { FaArrowLeft } from "react-icons/fa";
import { FaPlus, FaChevronLeft, FaChevronRight } from "react-icons/fa";

import BreadCrumb from "../../components/breadcrumb";
import Header from "../../components/header";
import MainModuleContainer from "../../components/ui/MainModuleContainer";
import CategoryMain from "../../components/ui/CategoryMain";
import CardsGrid from "../../components/cards/CardsGrid";
import GridItemWithProfile from "../../components/card/GridItemWithProfile";
import { Spinner } from "../../components/theme/Loader";
import ModuleBanner from "../../components/ui/ModuleBanner";
import AddModal from "../../components/modal/AddModal";
import { AddMassApp } from "../../services/massApp";

import {
  getAllAppCategories,
  getAllAppsBycategory,
  searchApps,
  clearApps,
} from "../../app/features/massapp";
import { NOTIFICATION_MODULES } from "../../app/features/user/global";
import { useTranslation } from "../../utils/useTranslation";
import { handleSearch } from "../../utils/common/fetchDataHelpers";

const MassApp = ({ isDashboard = false }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState(null);
  const [reload, setReload] = useState(false);
  const [addModal, setAddModal] = useState(false);
  const [isModalLoading, setIsModalLoading] = useState(false);
  const [savedApps, setSavedApps] = useState([]);
  const [isSavedLoading, setIsSavedLoading] = useState(false);

  const { t, currentLanguage } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const savedUser = searchParams.get("saved_user");
  const isSavedMode = Boolean(savedUser);

  const { token } = useSelector((state) => state.auth);
  const { categories, apps, isFetching, isSearching } = useSelector(
    (state) => state.massapp || {}
  );

  const categoriesRef = React.useRef(null);

  const scrollCategories = (dir = "right") => {
    const el = categoriesRef.current;
    if (!el) return;
    const distance = el.clientWidth ? Math.floor(el.clientWidth * 0.6) : 300;
    el.scrollBy({
      left: dir === "right" ? distance : -distance,
      behavior: "smooth",
    });
  };

  const onSearch = useCallback(handleSearch(setSearchQuery), [searchQuery]);

  // Fetch Categories
  useEffect(() => {
    if (!token) return;
    dispatch(getAllAppCategories({ token }))
      .unwrap()
      .then((data) => {
        const list = Array.isArray(data?.AllCategories)
          ? [...data.AllCategories].sort((a, b) => (a.index ?? 1000) - (b.index ?? 1000))
          : [];
        if (list.length > 0) {
          setActiveCategory(list[0]);
        }
      });
  }, [token, dispatch, isSavedMode]);

  // Fetch Apps or Search
  useEffect(() => {
    if (!token || !activeCategory || isSavedMode) return;

    let timeout;
    if (searchQuery?.trim()?.length > 0) {
      timeout = setTimeout(() => {
        dispatch(searchApps({ token, searchWord: searchQuery }));
      }, 300);
    } else {
      dispatch(getAllAppsBycategory({ token, id: activeCategory.id }));
    }

    return () => {
      clearTimeout(timeout);
      dispatch(clearApps());
    };
  }, [token, activeCategory, searchQuery, reload, dispatch, isSavedMode]);

  // When in saved mode, fetch saved items
  useEffect(() => {
    if (!isSavedMode) return;
    if (!token) return;

    const fetchSaved = async () => {
      setIsSavedLoading(true);
      try {
        const { data } = await client.get(`/save`, {
          headers: { Authorization: `Bearer ${token}` },
          params: { user_id: savedUser, module: "massApp" },
        });

        const allItems = (data?.data || []).reduce((acc, sub) => {
          const itemsList = sub.mass_app_result?.mass_apps || sub.data || sub.items || [];
          return [...acc, ...itemsList];
        }, []);

        // Filter out banners/top if any
        const filtered = allItems.filter((it) => !(it?.is_top || it?.top_id || it?.banner || it?.is_banner));
        
        setSavedApps(filtered);
      } catch (err) {
        console.error("MassApp: Failed to fetch saved items:", err);
        setSavedApps([]);
      } finally {
        setIsSavedLoading(false);
      }
    };

    fetchSaved();
  }, [isSavedMode, savedUser, token]);

  return (
    <Fragment>
      {!isDashboard && (
        <Header
          title={
            isSavedMode ? (
              <div className="flex flex-col gap-1">
                <div>
                  <button
                    type="button"
                    aria-label="back to profile"
                    onClick={() => (savedUser ? navigate(`/profile/${savedUser}`) : navigate(-1))}
                    className="inline-flex items-center gap-2 px-3 py-2 border rounded-md bg-white hover:bg-gray-50 text-sm text-gray-700 dark:bg-dark_bg_2 dark:text-white shadow-sm"
                  >
                    <FaArrowLeft />
                    <span className="font-medium">{t("back") || "Back"}</span>
                  </button>
                </div>
                <div>
                  <BreadCrumb items={[{ label: t("massApp") }]} />
                </div>
              </div>
            ) : (
              <BreadCrumb items={[{ label: t("massApp") }]} />
            )
          }
          {...(!isSavedMode
            ? {
                onSearch: onSearch,
                searchBy: "name",
                onAddButtonClick: () => setAddModal(true),
              }
            : {})}
        />
      )}

      {/* Categories */}
      {!searchQuery?.trim()?.length > 0 && (
        <div className="relative mb-3">
          <button
            type="button"
            onClick={() => scrollCategories("left")}
            className="hidden md:flex items-center justify-center absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-md border bg-white shadow"
          >
            <FaChevronLeft className="text-black dark:text-black" />
          </button>

          <div
            ref={categoriesRef}
            className="flex items-center gap-5 overflow-x-auto scrollbar-hidden px-10 md:px-12"
          >
            {isFetching && !categories ? (
              <Spinner />
            ) : (
              (categories?.AllCategories || []).map((category) => (
                <CategoryMain
                  key={category.id}
                  title={
                    currentLanguage === "fr"
                      ? category?.french_name || category?.name
                      : category?.name
                  }
                  selected={activeCategory?.id === category?.id}
                  onClick={() => setActiveCategory(category)}
                  className="min-w-fit"
                />
              ))
            )}
          </div>

          <button
            type="button"
            onClick={() => scrollCategories("right")}
            className="hidden md:flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-md border bg-white shadow"
          >
            <FaChevronRight className="text-black dark:text-black" />
          </button>
        </div>
      )}

      {/* COMMENTED OUT - Banner only shows in dashboard
      {!isSavedMode && (
        <ModuleBanner moduleName="mass_app" />
      )}
      */}

      <MainModuleContainer title={""} icon={null}>
        <div className={`transition-opacity duration-200 ${(isSavedMode ? isSavedLoading : isFetching) ? "opacity-75" : "opacity-100"}`}>
          {(isSavedMode ? savedApps : apps)?.length > 0 ? (
            <CardsGrid items={isSavedMode ? savedApps : apps}>
              {(app) => (
                <GridItemWithProfile
                  categoryId={activeCategory?.id}
                  key={app?.mass_app_id || app?.id}
                  item={app}
                  moduleType={NOTIFICATION_MODULES.MASS_APP}
                  onClick={() => {
                    const url = app?.app_url || app?.link || app?.app_link;
                    if (url) window.open(url, "_blank");
                  }}
                  onSaveItem={() => setReload(!reload)}
                />
              )}
            </CardsGrid>
          ) : (isSavedMode ? isSavedLoading : isFetching) ? (
            <Spinner />
          ) : (isSavedMode ? savedApps : apps)?.length === 0 && !isFetching ? (
            <div className="flex justify-center text-gray-400">
              {t("noAppsFound")}
            </div>
          ) : null}
        </div>
      </MainModuleContainer>
      <AddModal
        isOpen={addModal}
        onClose={() => setAddModal(false)}
        title={t("addMassApp") || "Add Mass App"}
        isLoading={isModalLoading}
      >
        {activeCategory?.id ? (
          <AddMassApp
            setAddModal={setAddModal}
            dispatch={dispatch}
            setReload={setReload}
            categoryId={activeCategory.id}
            setIsLoading={setIsModalLoading}
          />
        ) : (
          <div className="flex justify-center items-center p-4">
            <div className="text-center">
              <Spinner />
              <p className="mt-2 text-gray-500">{t("loadingCategories")}</p>
            </div>
          </div>
        )}
      </AddModal>
    </Fragment>
  );
};

export default MassApp;
