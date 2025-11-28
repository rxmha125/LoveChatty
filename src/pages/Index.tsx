// Update this page (the content is just a fallback if you fail to update the page)

import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

const Index = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // Always redirect to login to ensure user can establish identity
    navigate("/login");
  }, [navigate]);

  return null; // Render nothing while redirecting
};

export default Index;
