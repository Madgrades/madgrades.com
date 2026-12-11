// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { linkEvent, trackLinkClicks } from "./analytics-clicks.ts";

function link(html: string): HTMLAnchorElement {
  document.body.innerHTML = html;
  const a = document.querySelector("a");
  if (a === null) {
    throw new Error("no link");
  }
  return a;
}

afterEach(() => {
  delete window.analyticsEvent;
  document.body.innerHTML = "";
});

describe("linkEvent", () => {
  it("reads source PDFs and CSVs by their file type", () => {
    expect(
      linkEvent(link('<a href="/sources/pdf/1224.pdf#page=3">PDF</a>')),
    ).toEqual({ name: "source_open", params: { source_type: "pdf" } });
    expect(
      linkEvent(
        link('<a href="https://example.org/data/1224.CSV#L4-L9">CSV</a>'),
      ),
    ).toEqual({ name: "source_open", params: { source_type: "csv" } });
  });

  it("reads data issue reports from term rows and the sources box", () => {
    const email = {
      name: "data_issue_report",
      params: { report_channel: "email" },
    };
    expect(
      linkEvent(link('<a href="mailto:x" data-term-report="Fall 2024">!</a>')),
    ).toEqual(email);
    expect(
      linkEvent(link('<a href="mailto:x" data-issue-report="email">Email</a>')),
    ).toEqual(email);
    expect(
      linkEvent(
        link(
          '<a href="https://github.com/x" data-issue-report="github">GH</a>',
        ),
      ),
    ).toEqual({
      name: "data_issue_report",
      params: { report_channel: "github" },
    });
  });

  it("reads a language choice, and only a known one", () => {
    expect(
      linkEvent(link('<a href="/lang?to=zh-CN&back=%2F">中文</a>')),
    ).toEqual({
      name: "language_change",
      params: { chosen_language: "zh-CN" },
    });
    expect(linkEvent(link('<a href="/lang?to=xx">?</a>'))).toBeUndefined();
  });

  it("ignores other links, including a translation report", () => {
    expect(
      linkEvent(link('<a href="/courses/gxsj">Course</a>')),
    ).toBeUndefined();
    expect(
      linkEvent(link('<a href="mailto:hello@madgrades.com">Report</a>')),
    ).toBeUndefined();
  });
});

describe("trackLinkClicks", () => {
  it("sends one event for a click inside a tracked link", () => {
    const analyticsEvent = vi.fn();
    window.analyticsEvent = analyticsEvent;
    trackLinkClicks();
    const a = link('<a href="/sources/pdf/1224.pdf"><span>PDF</span></a>');
    a.addEventListener("click", (event) => {
      event.preventDefault();
    });
    a.querySelector("span")?.click();
    expect(analyticsEvent).toHaveBeenCalledOnce();
    expect(analyticsEvent).toHaveBeenCalledWith("source_open", {
      source_type: "pdf",
    });
  });
});
