import { createAsyncThunk } from "@reduxjs/toolkit";
import { client } from "../../../configs/client.js";

export const getAllAppCategoriesV2 = createAsyncThunk(
  "v2/app/getAllCategories",
  async ({ token }, { rejectWithValue, dispatch }) => {
    try {
      const { data } = await client.get("/v2/app/categories/all", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (data) {
        if (data.videoCategories) {
          dispatch({
            type: "video_mania/getVideoCategories/fulfilled",
            payload: { statusCode: 200, AllCategories: data.videoCategories },
          });
        }
        if (data.picCategories) {
          dispatch({
            type: "picCategory/getAllPicCategories/fulfilled",
            payload: { statusCode: 200, AllCategories: data.picCategories },
          });
        }
        if (data.newsCategories) {
          dispatch({
            type: "on_news/getOnNewsCategories/fulfilled",
            payload: { statusCode: 200, AllCategories: data.newsCategories },
          });
        }
        if (data.qafiCategories) {
          dispatch({
            type: "qafi/getQafiCategories/fulfilled",
            payload: { statusCode: 200, AllCategories: data.qafiCategories },
          });
        }
        if (data.gebcCategories) {
          dispatch({
            type: "ebic/getEbicCategories/fulfilled",
            payload: { statusCode: 200, AllCategories: data.gebcCategories },
          });
        }
        if (data.sportsCategories) {
          dispatch({
            type: "sports_and_sports/getSportsAndSportsCategories/fulfilled",
            payload: { statusCode: 200, AllCategories: data.sportsCategories },
          });
        }
        if (data.itemCategories) {
          dispatch({
            type: "/itemCategory/getAllItemCategories/fulfilled",
            payload: { statusCode: 200, AllCategories: data.itemCategories },
          });
        }
        if (data.tvProgmaxCategories) {
          dispatch({
            type: "tv_progmax/getTvProgmaxCategories/fulfilled",
            payload: { statusCode: 200, AllCategories: data.tvProgmaxCategories },
          });
        }
        if (data.kidVidsCategories) {
          dispatch({
            type: "kid_vids/getKidVidsCategories/fulfilled",
            payload: { statusCode: 200, AllCategories: data.kidVidsCategories },
          });
        }
        if (data.learningHobbiesCategories) {
          dispatch({
            type: "learning_and_hobbies/getLearningHobbiesCategories/fulfilled",
            payload: { statusCode: 200, AllCategories: data.learningHobbiesCategories },
          });
        }
        if (data.fanStarCategories) {
          dispatch({
            type: "fan_star/getFanStarCategories/fulfilled",
            payload: { statusCode: 200, AllCategories: data.fanStarCategories },
          });
        }
        if (data.cinematicCategories) {
          dispatch({
            type: "cinematic/getCinematicCategories/fulfilled",
            payload: { statusCode: 200, AllCategories: data.cinematicCategories },
          });
        }
        if (data.openLetterCategories) {
          dispatch({
            type: "open_letter/getLetterCategories/fulfilled",
            payload: { statusCode: 200, AllCategories: data.openLetterCategories },
          });
        }
      }

      return data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);
