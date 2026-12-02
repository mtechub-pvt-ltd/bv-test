import axios from 'axios';
async function test() {
  try {
    const url = 'https://qa.mtechub.com/download?path=/uploads/video.mp4';
    const res = await axios.head(url);
    console.log("Success with /download", res.status);
  } catch(e) {
    console.log("Failed /download", e.response?.status);
  }
}
test();
