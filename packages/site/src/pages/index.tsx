import "../index.css";
import type { ReactNode } from "react";
import Layout from "@theme/Layout";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";

export default function Home(): ReactNode {
  const { siteConfig } = useDocusaurusContext();
  return (
    <Layout
      title={siteConfig.title}
      description="A compact webgl-powered game engine for creating simple games fast">
      <main></main>
    </Layout>
  );
}
