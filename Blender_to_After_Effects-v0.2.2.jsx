
#target aftereffects
#targetengine "BlenderAEPanel"

(function BlenderAEPanel(thisObj) {

    var panelName = "Blender to After Effects";

    function buildUI(thisObj) {

        var win = (thisObj instanceof Panel)
            ? thisObj
            : new Window("palette", panelName, undefined,
                {resizeable: true});

        win.orientation = "column";
        win.alignChildren = ["fill", "top"];
        win.spacing = 10;
        win.margins = 15;

        // TITLE
        var title = win.add("statictext", undefined,
            "BLENDER TO AFTER EFFECTS");

        // FILE SELECTION
        var filePanel = win.add("panel", undefined,
            "Blender Export File");

        filePanel.orientation = "column";
        filePanel.alignChildren = ["left", "top"];
        filePanel.margins = 10;

        var filePath = filePanel.add("edittext", undefined,
            "No file selected");

        filePath.characters = 35;
        filePath.enabled = false;

        var browseBtn = filePanel.add("button", undefined,
            "Browse for JSX File");

        // IMPORT OPTIONS
        var importPanel = win.add("panel", undefined,
            "Import Options");

        importPanel.orientation = "column";
        importPanel.alignChildren = ["fill", "top"];
        importPanel.margins = 10;

        var importMode = importPanel.add("dropdownlist",
            undefined, [
                "Import Everything",
                "Import Cameras Only",
                "Import Objects Only"
            ]);

        importMode.selection = 0;
        importMode.preferredSize = [220, 25];
        importMode.minimumSize = [220, 25];
        importMode.maximumSize = [220, 25];
        importMode.alignment = ["left", "top"];

        // IMPORT BUTTON
        var importBtn = win.add("button", undefined,
            "IMPORT INTO AFTER EFFECTS");

        importBtn.preferredSize.height = 38;
        importBtn.enabled = false;

        var selectedFile = null;

        // BROWSE FOR BLENDER JSX
        browseBtn.onClick = function () {

            var file = File.openDialog(
                "Select Blender Export JSX",
                "*.jsx"
            );

            if (file) {
                selectedFile = file;
                filePath.text = file.name;
                importBtn.enabled = true;
            }
        };

        // IMPORT FUNCTION
        importBtn.onClick = function () {

            if (!selectedFile || !selectedFile.exists) {
                alert("Please select a valid JSX file.");
                return;
            }

            var mode = importMode.selection.index;

            var keepSections = {};

            if (mode === 0) {
                keepSections = {
                    "CAMERA 3D MARKERS": true,
                    "NULLS": true,
                    "SOLIDS": true,
                    "IMAGES": true,
                    "LIGHTS": true,
                    "CAMERAS": true
                };
            }

            if (mode === 1) {
                keepSections = {
                    "CAMERA 3D MARKERS": true,
                    "CAMERAS": true
                };
            }

            if (mode === 2) {
                keepSections = {
                    "NULLS": true,
                    "SOLIDS": true,
                    "IMAGES": true,
                    "LIGHTS": true
                };
            }

            try {

                // READ ORIGINAL BLENDER EXPORT
                selectedFile.encoding = "UTF-8";

                if (!selectedFile.open("r")) {
                    throw new Error("Could not open JSX file.");
                }

                var source = selectedFile.read();

                selectedFile.close();

                // FILTER EXPORT SECTIONS
                var lines = source.split(/\r\n|\n|\r/);

                var output = [];
                var currentSection = null;
                var foundSections = false;

                for (var i = 0; i < lines.length; i++) {

                    var line = lines[i];

                    var match = line.match(
                        /^\/\/\s+\*{5,}\s*(.*?)\s*\*{5,}\s*$/
                    );

                    if (match) {

                        currentSection = match[1].toUpperCase();
                        foundSections = true;

                        if (keepSections[currentSection]) {
                            output.push(line);
                        }

                        continue;
                    }

                    // Keep everything outside filtered sections.
                    if (currentSection === null ||
                        keepSections[currentSection]) {

                        output.push(line);
                    }
                }

                if (!foundSections) {
                    throw new Error(
                        "This does not appear to be a supported Blender export JSX file."
                    );
                }

                // CREATE TEMPORARY FILTERED SCRIPT
                var tempFile = File(
                    Folder.temp.fsName +
                    "/Blender_AE_Import_Temp.jsx"
                );

                tempFile.encoding = "UTF-8";

                if (!tempFile.open("w")) {
                    throw new Error(
                        "Could not create temporary import file."
                    );
                }

                tempFile.write(output.join("\n"));
                tempFile.close();

                // EXECUTE IMPORT
                try {
                    $.evalFile(tempFile);
                } finally {
                    tempFile.remove();
                }

            } catch (err) {

                alert(
                    "Blender Import Error:\n\n" +
                    err.toString()
                );

            }
        };

        win.onResizing = win.onResize = function () {
            this.layout.resize();
        };

        win.layout.layout(true);
        win.layout.resize();

        return win;
    }

    var panel = buildUI(thisObj);

    if (panel instanceof Window) {
        panel.center();
        panel.show();
    }

})(this);
