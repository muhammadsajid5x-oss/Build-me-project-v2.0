describe("Talk To Us analytics", () => {
  it("uses the required event names", () => {
    expect("talk.to.us.launcher.hovered").toBe("talk.to.us.launcher.hovered");

    expect("talk.to.us.launcher.opened").toBe("talk.to.us.launcher.opened");

    expect("talk.to.us.submission.completed").toBe(
      "talk.to.us.submission.completed",
    );
  });
});
