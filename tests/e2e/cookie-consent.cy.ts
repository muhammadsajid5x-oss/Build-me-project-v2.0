describe("Cookie Consent", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visit("/");
  });

  it("allows the visitor to accept all cookies", () => {
    cy.contains("button", "Accept all").should("be.visible").click();
    cy.contains("button", "Accept all").should("not.exist");
    cy.reload();
    cy.contains("button", "Accept all").should("not.exist");
  });

  it("allows the visitor to reject non-essential cookies", () => {
    cy.contains("button", "Reject non-essential").should("be.visible").click();
    cy.contains("button", "Reject non-essential").should("not.exist");
  });
});
