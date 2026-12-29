import React from "react";
import Container from "../../components/common/Container";
import SEO from "../../seo/seoConfig";

const Privacy = () => (
  <Container>
    <SEO page="privacy" />
    <div className="py-40 w-full">
      <h1 className="title-text font-600 text-dark">Privacy Policy</h1>
      <p className="para-text text-gray mt-12">
        Data protection, corporate privacy, and user security policies.
      </p>
    </div>
  </Container>
);

export default Privacy;
