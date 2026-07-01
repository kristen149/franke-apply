import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";

const XSL_CONTENT = `<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="html" encoding="UTF-8" />
  <xsl:template match="/">
    <html>
      <head>
        <title>FrankeApply Sitemap</title>
        <style>
          body {font-family: Arial, sans-serif; background:#f9f9f9; margin:2rem;}
          h1 {color:#222;}
          table {width:100%; border-collapse:collapse;}
          th, td {padding:0.5rem; border:1px solid #ddd; text-align:left;}
          th {background:#e2e8f0;}
          tr:nth-child(even) {background:#f1f5f9;}
        </style>
      </head>
      <body>
        <h1>FrankeApply Sitemap</h1>
        <table>
          <tr><th>URL</th><th>Changefreq</th><th>Priority</th><th>Last Modified</th></tr>
          <xsl:for-each select="urlset/url">
            <tr>
              <td><xsl:value-of select="loc"/></td>
              <td><xsl:value-of select="changefreq"/></td>
              <td><xsl:value-of select="priority"/></td>
              <td><xsl:value-of select="lastmod"/></td>
            </tr>
          </xsl:for-each>
        </table>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>`;

export const Route = createFileRoute("/sitemap/xsl")({
  server: {
    handlers: {
      GET: async () => {
        return new Response(XSL_CONTENT, {
          headers: {
            "Content-Type": "application/xml",
          },
        });
      },
    },
  },
});
