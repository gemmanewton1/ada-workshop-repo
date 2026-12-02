import { Link } from "react-router-dom";
import EmptyState from "../Components/EmptyState";

const NotFound = () => (
  <section className="view">
    <EmptyState icon="search" title="Page not found">
      That page doesn&apos;t exist, or it may have moved. <Link to="/">Go back home</Link>.
    </EmptyState>
  </section>
);

export default NotFound;
