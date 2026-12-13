// Answering the first quest's questions in end-to-end tests, right or wrong on purpose.
import questions from "../../content/ctfl/v4.0.1/questions/1.1-what-is-testing.json";

type Item = Record<string, any>;

export function answerItem(item: Item, wrong: boolean) {
  switch (item.format) {
    case "single-choice": {
      const pick = item.options.find((o: Item) => (wrong ? o.id !== item.correct : o.id === item.correct));
      cy.contains("label", pick.text).click();
      break;
    }
    case "multiple-select":
      for (const id of item.correct) cy.contains("label", item.options.find((o: Item) => o.id === id).text).click();
      break;
    case "true-false":
      cy.contains("label", item.correct ? "True" : "False").click();
      break;
    case "matching":
      for (const p of item.prompts) cy.contains("label", p.text).invoke("attr", "for").then((id) => cy.get(`[id="${id}"]`).select(item.correct[p.id]));
      break;
    case "ordering": {
      // Move each item, in answer-key order, up to its position.
      item.correct.forEach((id: string, target: number) => {
        const text = item.items.find((x: Item) => x.id === id).text;
        cy.get("ol > li").then(($lis) => {
          const at = [...$lis].findIndex((li) => li.textContent?.includes(text));
          for (let k = at; k > target; k--) cy.get(`button[aria-label='Move "${text}" up']`).click();
        });
      });
      break;
    }
  }
}

export const quest11Items: Item[] = (questions as { items: Item[] }).items;
