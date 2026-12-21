import React from "react";
import { useParams } from "react-router-dom";
import Container from "../../components/common/Container";

const BlogDetail = () => {
  const { id } = useParams();
  return (
    <Container>
      <div className="py-40 w-full">
        <h1 className="title-text font-600 text-dark">Article Details</h1>
        {id && <p className="small-text text-gray mt-8">Article: {id}</p>}
      </div>
    </Container>
  );
};

export default BlogDetail;
