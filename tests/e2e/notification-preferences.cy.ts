describe("Notification Preferences", () => {
  beforeEach(() => {
    cy.visit("/");
    cy.clearLocalStorage();
    cy.reload();
  });

  it("loads previously saved notification preferences", () => {
    cy.window().then((window) => {
      window.localStorage.setItem(
        "cupcommit-notification-preferences",
        JSON.stringify({
          push: false,
          guides: true,
          toolkit: false,
          learningCircle: true,
          offers: false,
        }),
      );
    });

    cy.reload();

    cy.get('button[aria-label="Cup&Commit Alerts"]')
      .should("be.visible")
      .click();

    cy.get(
      'input[aria-label="Enable New guides and case studies notifications"]',
    ).should("be.checked");

    cy.get(
      'input[aria-label="Enable Learning Circle and sessions notifications"]',
    ).should("be.checked");

    cy.get(
      'input[aria-label="Enable Toolkit and audit updates notifications"]',
    ).should("not.be.checked");
  });
});
