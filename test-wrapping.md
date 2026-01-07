<mark data-comment="1"># Test Document with Long Lines</mark>
<!-- COMMENT-1: Ok wher is the thing please -->

This is a normal short line.

This is an extremely long line that will definitely wrap in the browser when the viewport is not wide enough to display all of this text on a single visual line, demonstrating how the line wrapping visual indicators work in the ReviewMD interface.

Another short line here.

- This is a list item that is also very long and will wrap across multiple visual lines in the browser when the viewport width is constrained, showing how wrapped content appears with the continuation border.
- Short item
- Another extremely long list item with lots of text that goes on and on and on, describing various features and implementation details that require significant horizontal space to display completely without any line breaks whatsoever.

## Code Block

```javascript
const veryLongFunctionName = (parameterOne, parameterTwo, parameterThree, parameterFour, parameterFive) => {
  return "This is a very long return statement that demonstrates how code blocks handle wrapping";
};
```

## Table

| Column A | Column B with a very long header that will cause wrapping in narrow viewports |
|----------|-------------------------------------------------------------------------------|
| Short    | This is a very long table cell content that will wrap when the viewport is too narrow to display it all on one line |
| Value    | Normal cell |

End of test document.
