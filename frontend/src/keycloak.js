import Keycloak from "keycloak-js";

const keycloak = new Keycloak({
  url: "http://localhost:8080",
  realm: "unirooms",
  clientId: "uniroom-frontend",
});

export default keycloak;
