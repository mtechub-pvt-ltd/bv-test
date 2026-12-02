import { useSelector } from "react-redux";
import logoLight from "../../assets/light_logo.png";
import logoDark from "../../assets/dark_logo.png";

const AppLogo = ({ className = "", alt = "Wotcha Gotcha", mode: modeOverride, style }) => {
  const themeMode = useSelector((state) => state.theme?.mode);
  const mode = modeOverride || themeMode || "light";
  const src = mode === "dark" ? logoDark : logoLight;

  return <img src={src} alt={alt} className={className} style={style} />;
};

export { logoLight, logoDark };
export default AppLogo;
