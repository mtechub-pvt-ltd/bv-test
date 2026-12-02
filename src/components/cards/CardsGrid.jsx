import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useInfiniteScroll } from "../../hooks/useInfiniteScroll";

const CardsGrid = ({
  items = [],
  children,
  initialVisible = 5,
  increment = 5,
  featuredFirst = false,
  emptyMessage = "No record found",
  horizontal = false,
  onReachEnd,
  hasMore = false,
  isLoadingMore = false,
}) => {
  const [visible, setVisible] = useState(initialVisible);
  const theme = useSelector((state) => state.theme) || {};
  const scrollRef = useInfiniteScroll({
    enabled: horizontal && Boolean(onReachEnd),
    hasMore,
    isLoading: isLoadingMore,
    onLoadMore: onReachEnd,
    axis: "x",
  });

  useEffect(() => {
    setVisible(initialVisible);
  }, [items?.length, initialVisible]);

  const handleShowMore = () => {
    setVisible((v) => v + increment);
  };

  const handleShowLess = () => {
    setVisible(initialVisible);
  };

  const list = Array.isArray(items) ? items : [];

  if (list.length === 0) {
    return (
      <div className="flex justify-center text-gray-400 py-6">
        {emptyMessage}
      </div>
    );
  }

  // When featuredFirst is true, the first item is shown as a featured element
  // and `visible` should count how many non-featured (small) items to show.
  const startIndex = featuredFirst ? 1 : 0;
  const availableCount = Math.max(0, list.length - startIndex);
  const allShown = visible >= availableCount;

  const btnClass = `${theme.bgColor || "bg-gray-100"} text-white px-4 py-2 rounded-md text-sm`;

  return (
    <div>
      {/* If featuredFirst is true, render first item separately (and mark it featured when possible) */}
      {featuredFirst && list.length > 0 ? (
        <div className="mb-0">
          {(() => {
            const first = list[0];
            const el = children(first);
            // Try to attach a `featured` prop if the child is a valid React element
            try {
              const ReactCore = require("react");
              if (ReactCore.isValidElement(el)) {
                return ReactCore.cloneElement(el, { featured: true });
              }
            } catch (e) {
              // fallback: just return element as is
            }
            return el;
          })()}
        </div>
      ) : null}

      {horizontal ? (
        <div ref={scrollRef} className="cards-container-horizontal">
          {list.map((item, idx) => {
            const el = children(item, idx);
            try {
              const ReactCore = require("react");
              if (ReactCore.isValidElement(el)) {
                const key = el.key ?? item?.id ?? item?.news_id ?? item?.gebc_id ?? idx;
                return ReactCore.cloneElement(el, { key });
              }
            } catch (e) { }
            return <div key={item?.id ?? item?.news_id ?? item?.gebc_id ?? idx}>{el}</div>;
          })}
        </div>
      ) : (
        <>
          <div className="cards-container">
            {list.slice(startIndex, startIndex + visible).map((item, idx) => {
              const el = children(item, idx);
              try {
                const ReactCore = require("react");
                if (ReactCore.isValidElement(el)) {
                  const key = el.key ?? item?.id ?? item?.news_id ?? item?.gebc_id ?? idx;
                  return ReactCore.cloneElement(el, { key });
                }
              } catch (e) { }
              return <div key={item?.id ?? item?.news_id ?? item?.gebc_id ?? idx}>{el}</div>;
            })}
          </div>
          {list.length > 0 && (
            <div className="mt-3">
              {!allShown ? (
                <button className={btnClass} onClick={handleShowMore}>
                  Show more
                </button>
              ) : list.length > initialVisible ? (
                <button className={btnClass} onClick={handleShowLess}>
                  Show less
                </button>
              ) : null}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default CardsGrid;
