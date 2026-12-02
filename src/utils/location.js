let cscPromise = null;

const loadCsc = () => {
  if (!cscPromise) {
    cscPromise = import("country-state-city").then((mod) => ({
      City: mod.City,
      State: mod.State,
    }));
  }
  return cscPromise;
};

export const getStateOptions = async (countryCode) => {
  if (!countryCode) return [];
  const { State } = await loadCsc();
  return State.getStatesOfCountry(countryCode).map((state) => ({
    id: state.isoCode,
    name: state.name,
  }));
};

export const getCityOptions = async (countryCode, stateCode) => {
  if (!countryCode) return [];
  const { City } = await loadCsc();
  if (stateCode) {
    return City.getCitiesOfState(countryCode, stateCode).map((city) => ({
      id: city.name,
      name: city.name,
    }));
  }
  return City.getCitiesOfCountry(countryCode).map((city) => ({
    id: city.name,
    name: city.name,
  }));
};

export const getStateName = async (countryCode, stateCode) => {
  if (!countryCode || !stateCode) return stateCode || "";
  const { State } = await loadCsc();
  return State.getStateByCodeAndCountry(stateCode, countryCode)?.name || stateCode;
};

export const getStateCodeByName = async (countryCode, stateName) => {
  if (!countryCode || !stateName) return "";
  const states = await getStateOptions(countryCode);
  const normalized = String(stateName).trim().toLowerCase();
  const match = states.find(
    (state) =>
      state.id.toLowerCase() === normalized || state.name.toLowerCase() === normalized
  );
  return match?.id || stateName;
};
