import React from "react";
import { useParams } from "react-router-dom";
import Container from "../../components/common/Container";

const Supplier = () => {
  const { brandName } = useParams();
  return (
    <Container>
      <div className="py-40 w-full">
        <h1 className="title-text font-600 text-dark">Authorized Dealers & Distribution Hubs</h1>
        {brandName && <p className="small-text text-gray mt-8">Brand: {brandName}</p>}
        <p className="para-text text-gray mt-12">
          Find authorized distributors and regional supply hubs across India.
        </p>
      </div>
    </Container>
  );
};

export default Supplier;
