describe("Talk To Us", () => {
  it("opens the Talk To Us dialog", () => {
    cy.visit("/");

    cy.get('button[aria-label="Talk to Us"]').click();

    cy.get('dialog[aria-label="Talk To Us"]').should("be.visible");
  });
});
