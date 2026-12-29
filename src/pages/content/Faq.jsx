import React from "react";
import Container from "../../components/common/Container";
import SEO from "../../seo/seoConfig";

const Faq = () => (
  <Container>
    <SEO page="faq" />
    <div className="py-40 w-full">
      <h1 className="title-text font-600 text-dark">Technical FAQ</h1>
      <p className="para-text text-gray mt-12">
        Frequently asked questions regarding PVC thickness, overlap, hardware installation, and delivery.
      </p>
    </div>
  </Container>
);

export default Faq;
