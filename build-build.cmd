rem Compile "build.csx" into "build.exe"
del build.exe
C:\Windows\Microsoft.NET\Framework\v4.0.30319\csc.exe build.csx
@rem set CSC=C:\Users\benrw\OneDrive\Projects\workoutcalc\workoutcalc\bin\roslyn\csc.exe
@rem "%CSC%" /nologo /target:exe /r:System.dll /r:System.Core.dll /out:build.exe build.csx
.\build.exe .
