using System;
using System.Text;
using System.IO;
using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;

public class Program
{
    public static void Main(string[] args)
    {
        if (args.Length == 0) 
        {
            Console.WriteLine("Please specify a directory.");
            return;
        }

        Console.WriteLine("Building...");

        string rootPath = args[0];
        string componentsPath = Path.Combine(rootPath, "src");
        string outputPath = Path.Combine(rootPath, "docs", "bundle.js");

        var output = new StringBuilder();
        /* for Vue 3, `app` has to be defined first, 
         * so that we can use app.component() to define components below */ 
        output.AppendLine("const app = Vue.createApp();");
        /* Vue 2.7 or Vue 3: define composition API functions (to avoid having to prefix them with `Vue.`) */
        output.Append(@"
const nextTick = Vue.nextTick;
const ref = Vue.ref;
const watch = Vue.watch;
const computed = Vue.computed;
const reactive = Vue.reactive;
const onMounted = Vue.onMounted;
const onBeforeUnmount = Vue.onBeforeUnmount;
const defineComponent = Vue.defineComponent;
const toRef = Vue.toRef;
    ");

        foreach (FileInfo fi in new DirectoryInfo(componentsPath).GetFiles()) 
        {
            if (fi.Extension == ".vue") 
            {
                output.AppendLine(new VueLoader(fi.FullName).GetJavaScript());
            }
            else if (fi.Extension == ".js") 
            {
                output.AppendLine(RemoveJsExports(fi.FullName));
            }
            else if (fi.Extension == ".ts") 
            {
                output.AppendLine(TsToJs(fi.FullName));
            }
        }
        
        var outputDir = Path.GetDirectoryName(outputPath);
        if (!string.IsNullOrEmpty(outputDir))
            Directory.CreateDirectory(outputDir);

        File.WriteAllText(outputPath, output.ToString());

        Console.WriteLine("Done!");
    }

    public static string RemoveJsExports(string filename) 
    {
        // Remove "export"s from JavaScript file
        List<string> lines = File.ReadAllText(filename).Replace("\r\n", "\n").Split('\n').ToList();

        StringBuilder output = new StringBuilder();
        foreach (string line in lines) 
        {
            if (line.StartsWith("export ")) 
            {
                output.AppendLine(line.Substring(7)); // remove "export" from start of line
            } 
            else 
            {
                output.AppendLine(line); // no changes
            }
        }

        return output.ToString();
    }

    


    public class VueLoader
    {
        string _filename;
        string _componentName;
		bool _vue3;


        public VueLoader(string filename)
        {
            //if (filename[1] != ':') // If filename hasn't already been mapped (e.g. C:\inetpub\wwwroot\)...
            //    filename = HttpContext.Current.Server.MapPath(filename); // ...then map it

            _filename = filename;
            FileInfo fi = new FileInfo(_filename);

            _componentName = fi.Name.Substring(0, fi.Name.Length - fi.Extension.Length);

            if (!(_componentName.Contains('-') // contains hyphen
               || _componentName.Where(c => char.IsUpper(c)).Count() >= 2 // contains at least 2 uppercase characters
            ))
                throw new Exception("Component name needs to be either kebab-case or PascalCase ('" + _componentName + "')");
            // "In most projects, component names should always be PascalCase in single-file 
            //  components and string templates - but kebab-case in DOM templates."
            // -- https://vuejs.org/v2/style-guide/

            _vue3 = true;

            this.LoadSFC();
        }



        string _parsedScript;
        string _parsedStyle;

        private void LoadSFC()
        {
            List<string> templateLines = new List<string>();
            List<string> rawScriptLines = new List<string>();
            List<string> styleLines = new List<string>();

            bool inTemplate = false;
            bool inScript = false;
            bool inStyle = false;
            bool isTypeScriptScript = false;

            using (StreamReader file = File.OpenText(_filename))
            {
                while (!file.EndOfStream)
                {
                    string line = file.ReadLine();

                    if (line == "<template>")
                    {
                        inTemplate = true;
                    }
                    else if (line == "</template>")
                    {
                        inTemplate = false;
                    }
                    else if (line == "<script>" || line == "<script lang=\"ts\">")
                    {
                        inScript = true;
                        isTypeScriptScript = line.Contains("lang=\"ts\"");
                    }
                    else if (line == "</script>")
                    {
                        inScript = false;
                    }
                    else if (line == "<style>")
                    {
                        inStyle = true;
                    }
                    else if (line == "</style>")
                    {
                        inStyle = false;
                    }
                    else
                    {
                        if (((inTemplate ? 1 : 0) + (inScript ? 1 : 0) + (inStyle ? 1 : 0)) > 1)
                            throw new Exception("Multiple sections detected. Failed to parse SFC.");

                        if (inTemplate)
                            templateLines.Add(line);
                        else if (inScript)
                            rawScriptLines.Add(line); // Collect raw lines; do NOT strip TS per line
                        else if (inStyle)
                            styleLines.Add(line);
                    }
                }
            }

            List<string> errors = new List<string>();
            if (templateLines.Count == 0)
                errors.Add("<template> not found");
            if (rawScriptLines.Count == 0)
                errors.Add("<script> not found");
            if (errors.Count > 0)
                throw new Exception("Unable to parse component '" + _filename + "': \n\n" + string.Join("\n", errors));

            // 1. Transform TS -> JS as a complete block before rewriting export default
            string scriptText = string.Join(Environment.NewLine, rawScriptLines);
            if (isTypeScriptScript)
            {
                scriptText = TransformScriptForGlobalBundle(scriptText);
            }

            // 2. Remove `components: { ... }` from the JS/TS-transformed script
            List<string> scriptLines = RemoveComponentsOption(
                scriptText.Replace("\r\n", "\n").Split('\n').ToList()
            );

            // Trim trailing blank lines from script
            while (scriptLines.Count > 0 && string.IsNullOrWhiteSpace(scriptLines[scriptLines.Count - 1]))
                scriptLines.RemoveAt(scriptLines.Count - 1);

            if (_vue3)
                errors.AddRange(CheckForVue3Errors(templateLines, scriptLines));

            // 3. Locate export default and rewrite to app.component(...)
            int exportDefaultIdx = -1;
            bool needToFixClosingBrace = false;

            for (int i = 0; i < scriptLines.Count; i++)
            {
                string trimmedLine = scriptLines[i].Trim();
                if (trimmedLine == "export default {" || trimmedLine.EndsWith("export default {"))
                {
                    exportDefaultIdx = i;
                    needToFixClosingBrace = true;
                    break;
                }
                if (trimmedLine == "export default Vue.extend({"
                    || trimmedLine == "export default defineComponent({"
                    || trimmedLine.StartsWith("export default defineComponent("))
                {
                    exportDefaultIdx = i;
                    needToFixClosingBrace = false;
                    break;
                }
            }

            if (exportDefaultIdx == -1)
                errors.Add("Start of component not found (export default)");

            if (scriptLines.Count > 0 && !new[] { "}", "})", "});" }.Contains(scriptLines.Last().Trim()))
                errors.Add("End of component not found");

            if (errors.Count > 0)
                throw new Exception("Unable to parse component '" + _filename + "': \n\n" + string.Join("\n", errors));

            scriptLines[exportDefaultIdx] = (_vue3 ? "app" : "Vue") + ".component('" + _componentName + "', {";
            scriptLines.Insert(exportDefaultIdx + 1, "    template: " + BuildTemplateString(templateLines) + ",");

            if (needToFixClosingBrace)
                scriptLines[scriptLines.Count - 1] = "});";

            _parsedScript = string.Join(Environment.NewLine, scriptLines);
            _parsedStyle = string.Join(Environment.NewLine, styleLines);
        }

        private static List<string> RemoveComponentsOption(List<string> lines)
        {
            var result = new List<string>();
            bool inComponentsSection = false;

            foreach (string line in lines)
            {
                string trimmed = line.Trim();

                if (trimmed.StartsWith("components: {"))
                {
                    if (!trimmed.EndsWith("},"))
                        inComponentsSection = true;
                    continue;
                }

                if (inComponentsSection)
                {
                    if (trimmed.EndsWith("},"))
                        inComponentsSection = false;
                    continue;
                }

                result.Add(line);
            }

            return result;
        }


            
        private List<string> CheckForVue3Errors(List<string> templateLines, List<string> scriptLines)
        {
            List<string> errors = new List<string>();

            if (templateLines.First().Trim().StartsWith("<!--"))
                errors.Add("Template starts with a comment: `this.$el` will not work");

            if (templateLines.Last().Trim().EndsWith("-->"))
                errors.Add("Template ends with a comment: `this.$el` will not work");

            var valueMatch = new Regex(@"(this|self)\.value[.);,[ \r\n]"); // match `this.value` or `self.value` followed by a full stop, closing bracket, semicolon, etc.

            bool beforeDestroy = false, beforeUnmount = false;

            foreach (string line in scriptLines) 
            {
                if (line.Contains("$emit('input'") || line.Contains("$emit(\"input\""))
                    errors.Add("Emits `input` event (should be `update:modelValue`)");

                string trimmedLine = line.Trim();
                if ((trimmedLine.StartsWith("value:") || trimmedLine.StartsWith("'value':") || trimmedLine.StartsWith("\"value\":"))
                    && line.Contains("for use with v-model"))
                    errors.Add("Use of `value` prop (should be `modelValue`)");

                if (valueMatch.IsMatch(line))
                    errors.Add("Use of `this.value` or `self.value` (should be `.modelValue`)");

                if (trimmedLine.StartsWith("beforeDestroy: function") || trimmedLine.StartsWith("beforeDestroy() {"))
                    beforeDestroy = true;

                if (trimmedLine.StartsWith("beforeUnmount: function") || trimmedLine.StartsWith("beforeUnmount() {"))
                    beforeUnmount = true;
            }

            if (beforeDestroy && !beforeUnmount)
                errors.Add("`beforeDestroy` lifecycle option has been renamed to `beforeUnmount`");

            return errors;
        }

        // Write HTML output
//        public HtmlString Parse()
//        {
//            string style = string.IsNullOrWhiteSpace(_parsedStyle) ? "" :
// $@"<style>
// {_parsedStyle}
// </style>";
//             return new System.Web.HtmlString(
// $@"{style}
// <script>
// {_parsedScript}
// </script>
// ");
//        }

        public string GetJavaScript()
        {
            // Possible future TODO: Add support for <style> tag
            // Maybe using code like this:
            //     ------------------------------------------------------------------------------
            //     var customStyles = document.createElement('style'); 
            //     customStyles.appendChild(document.createTextNode(
            //        'body { background-color: ' + localStorage.getItem('background-color') + '}'
            //     ));
            //     document.documentElement.insertBefore(customStyles); 
            //     ------------------------------------------------------------------------------
            // See https://stackoverflow.com/questions/9345003/can-i-inject-a-css-file-programmatically-using-a-content-script-js-file
        
            // Add styles
            string styles = "";
            if (!string.IsNullOrWhiteSpace(_parsedStyle)) 
            {
                styles = @"
                {   // this is wrapped in a block because there might be more than 
                    // one component with styles, in which case we will have 
                    // multiple 'componentStyles' variables and don't want them to clash!
                    const componentStyles = document.createElement('style');
                    componentStyles.textContent = `" + _parsedStyle + @"`;
                    document.head.appendChild(componentStyles);
                }";
            }

            return _parsedScript + styles;
        }


        private string BuildTemplateString(List<string> templateLines)
        {
            // Convert template to JavaScript string
            return string.Join("\n+",
                templateLines.Select(
                    line => "\""
                    + line.Replace("\\", "\\\\") // replace \ with \\ (e.g. if "\n" is used in JS expression in the template)
                          .Replace("\"", "\\\"") // replace " with \"
                    + "\\n" // preserve newlines in template string (e.g. so that "white-space: pre-line" works correctly)
                    + "\""
                )
            );
            // FUTURE TODO (when IE 11 is no longer in use) : Use ES6 template literal instead :-
            // FUTURE // return "`" + string.Join(Environment.NewLine, templateLines)
            // FUTURE //     .Replace("\\", "\\\\") // replace \ with \\ (e.g. if "\n" is used in JS expression in the template)
            // FUTURE //     .Replace("`", "\\`") // replace ` with \`
            // FUTURE // + "`";
        }


    }


    public static string TsToJs(string filename)
    {
        return TransformScriptForGlobalBundle(File.ReadAllText(filename));
    }

    public static string TransformScriptForGlobalBundle(string source, string loader = "ts", bool stripImports = true)
    {
        string js = EsbuildTransform(source, loader: loader);
        js = StripTopLevelExportsForGlobalBundle(js);
        if (stripImports)
            js = StripImportsForGlobalBundle(js);
        return js;
    }


    public static string StripTopLevelExportsForGlobalBundle(string js)
    {
        // Quick guard for simple global concatenation; if you use `export { Foo }`,
        // prefer bundling or handling exports explicitly rather than regexes.
        var lines = js.Replace("\r\n", "\n").Split('\n');
        var sb = new StringBuilder();
        foreach (var line in lines)
        {
            // In StripTopLevelExportsForGlobalBundle:
            string trimmedStart = line.TrimStart();
            if (trimmedStart.StartsWith("export ") && !trimmedStart.StartsWith("export default"))
            {
                int idx = line.IndexOf("export ");
                sb.AppendLine(line.Remove(idx, "export ".Length));
            }
            else
            {
                sb.AppendLine(line);
            }
        }
        return sb.ToString();
    }

    public static string StripImportsForGlobalBundle(string js)
    {
        var lines = js.Replace("\r\n", "\n").Split('\n');
        var sb = new StringBuilder();
        bool inMultilineImport = false;

        foreach (var line in lines)
        {
            string trimmed = line.Trim();

            if (inMultilineImport)
            {
                if (trimmed.Contains(" from ") && trimmed.EndsWith(";"))
                    inMultilineImport = false;
                continue;
            }

            if (trimmed.StartsWith("import "))
            {
                // Single-line import (including side-effect imports like `import "foo";`)
                if (trimmed.EndsWith(";"))
                    continue;

                // Multi-line import block
                inMultilineImport = true;
                continue;
            }

            sb.AppendLine(line);
        }

        return sb.ToString();
    }


    public static string EsbuildTransform(string source, string loader = "ts", string target = "es2020")
    {
        var psi = new System.Diagnostics.ProcessStartInfo
        {
            FileName = @"C:\Program Files\esbuild\esbuild.exe",
            Arguments = string.Format("--loader={0} --target={1}", loader, target),
            RedirectStandardInput = true,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true,
            StandardOutputEncoding = new UTF8Encoding(false),
            StandardErrorEncoding = new UTF8Encoding(false)
        };

        var process = System.Diagnostics.Process.Start(psi);
        if (process == null)
            throw new Exception("Failed to start esbuild.");

        process.StandardInput.Write(source);
        process.StandardInput.Close();

        string stdout = process.StandardOutput.ReadToEnd();
        string stderr = process.StandardError.ReadToEnd();
        process.WaitForExit();

        if (process.ExitCode != 0)
            throw new Exception($"esbuild failed (exit {process.ExitCode}):\n{stderr}");

        return stdout;
    }

}
