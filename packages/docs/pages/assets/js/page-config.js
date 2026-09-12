const configElement = document.querySelector("config");

const hideToc = !!configElement.attributes.getNamedItem("hideToc");
const hideFooter = !!configElement.attributes.getNamedItem("hideFooter");
const contentWidth = configElement.attributes.getNamedItem("contentWidth");

if (hideToc) {
  const containerRow = document.querySelector("body > .container > .row");
  const tocCol = containerRow.querySelector("& > div:first-child");
  tocCol.style.visibility = "collapse";
}

if (contentWidth) {
  const containerRow = document.querySelector("body > .container > .row");
  const tocCol = containerRow.querySelector("& > div:first-child");
  const contentCol = document.querySelector("[role=main]");

  switch (contentWidth.value) {

    case "center": {
      contentCol.classList.remove("col-md-9");
      contentCol.classList.add("col-md-6");
      break;
    }
    case "wide": {
      contentCol.classList.remove("col-md-9");
      contentCol.classList.add("col-md-8");
      contentCol.classList.add("offset-md-2");
      tocCol.hidden = true;
      break;
    }
    case "stretch": {
      contentCol.classList.remove("col-md-9");
      contentCol.classList.add("col-md-12");

      tocCol.hidden = true;
      break;
    }
  }
}

if (hideFooter) {
  const footer = document.querySelector("footer");
  footer.hidden = true;
}
