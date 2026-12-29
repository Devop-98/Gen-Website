import React from "react";
import Container from "../../components/common/Container";
import SEO from "../../seo/seoConfig";

const Terms = () => (
  <Container>
    <SEO page="terms" />
    <div className="py-40 w-full">
      <h1 className="title-text font-600 text-dark">Terms of Service</h1>
      <p className="para-text text-gray mt-12">
        Commercial order fulfillment, warranty, and return policies.
      </p>
    </div>
  </Container>
);

export default Terms;
