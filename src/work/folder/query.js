const COLUMNS = ["company", "title", "started", "ended"];

/**
 * A small SQL reader for the VortexNet page. It only ever reads the job list on the page.
 * Returns the rows in order, which ones matched, and the columns asked for. Throws a plain hint.
 */
export function runQuery(text, jobs) {
  const pattern = /\s*(?:'((?:[^']|'')*)'|(<=|>=|<>|!=|[=<>(),*;])|([A-Za-z_]\w*)|(\d+)|(\S))/g;
  const tokens = [...text.matchAll(pattern)].map(([, string, sign, word, number, other]) =>
    string !== undefined
      ? { string: string.replace(/''/g, "'") }
      : sign
        ? { sign }
        : word
          ? { word: word.toLowerCase() }
          : number
            ? { number: Number(number) }
            : { other },
  );
  let position = 0;
  const fail = (message) => {
    throw new Error(message);
  };
  const next = () => tokens[position];
  const eatWord = (word) => next()?.word === word && !!++position;
  const eatSign = (sign) => next()?.sign === sign && !!++position;
  const needWord = (word) => eatWord(word) || fail(`Expected "${word}".`);
  const needSign = (sign, message) => eatSign(sign) || fail(message);
  const column = () =>
    COLUMNS.includes(next()?.word)
      ? tokens[position++].word
      : fail(`The columns are ${COLUMNS.join(", ")}.`);
  const value = () => {
    const token = next();
    if (token?.string === undefined && token?.number === undefined)
      fail("Put the value in single quotes, like 'Tesla'.");
    position++;
    return String(token.string ?? token.number).toLowerCase();
  };
  const lower = (cell) => (cell == null ? null : cell.toLowerCase());

  needWord("select");
  let columns = COLUMNS;
  let count = false;
  if (eatWord("count")) {
    if (!(eatSign("(") && eatSign("*") && eatSign(")"))) fail("Expected count(*).");
    count = true;
  } else if (!eatSign("*")) {
    columns = [column()];
    while (eatSign(",")) columns.push(column());
  }
  needWord("from");
  if (!eatWord("work")) fail("The table is called work.");

  function condition() {
    if (eatWord("not")) {
      const test = condition();
      return (row) => !test(row);
    }
    if (eatSign("(")) {
      const test = either();
      needSign(")", "Missing a closing bracket.");
      return test;
    }
    const name = column();
    if (eatWord("is")) {
      const not = eatWord("not");
      needWord("null");
      return (row) => (row[name] == null) !== not;
    }
    const not = eatWord("not");
    if (eatWord("like")) {
      const like = value()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
        .replace(/%/g, ".*")
        .replace(/_/g, ".");
      const test = new RegExp(`^${like}$`, "i");
      return (row) => row[name] != null && test.test(row[name]) !== not;
    }
    if (eatWord("in")) {
      needSign("(", "Expected a list in brackets.");
      const list = [value()];
      while (eatSign(",")) list.push(value());
      needSign(")", "Missing a closing bracket.");
      return (row) => row[name] != null && list.includes(lower(row[name])) !== not;
    }
    const sign = next()?.sign;
    const compare = {
      "=": (a, b) => a === b,
      "<>": (a, b) => a !== b,
      "!=": (a, b) => a !== b,
      "<": (a, b) => a < b,
      ">": (a, b) => a > b,
      "<=": (a, b) => a <= b,
      ">=": (a, b) => a >= b,
    }[sign];
    if (not || !compare) fail("Expected a comparison, like =.");
    position++;
    const wanted = value();
    return (row) => row[name] != null && compare(lower(row[name]), wanted);
  }
  function chain(word, part, join) {
    let test = part();
    while (eatWord(word)) {
      const before = test;
      const after = part();
      test = (row) => join(before(row), after(row));
    }
    return test;
  }
  const both = () => chain("and", condition, (a, b) => a && b);
  function either() {
    return chain("or", both, (a, b) => a || b);
  }

  const test = eatWord("where") ? either() : () => true;
  const rows = [...jobs];
  if (eatWord("order")) {
    needWord("by");
    const name = column();
    const down = eatWord("desc") ? -1 : (eatWord("asc"), 1);
    rows.sort((a, b) => {
      if (a[name] == null) return 1;
      if (b[name] == null) return -1;
      return (a[name] < b[name] ? -1 : a[name] > b[name] ? 1 : 0) * down;
    });
  }
  let limit = Infinity;
  if (eatWord("limit")) {
    if (next()?.number === undefined) fail("Limit needs a number.");
    limit = tokens[position++].number;
  }
  eatSign(";");
  if (next()) fail(`Can't read "${Object.values(next())[0]}".`);
  const matched = rows.filter(test).slice(0, count ? Infinity : limit);
  return { rows, matched: new Set(matched), columns, count };
}

export { COLUMNS };
