import fs from 'fs-extra';
import tmp from 'tmp';
import {exec} from "child-process-promise";

export class IsoBuilder {
  static async buildFiles(workDir: string, files: Record<string, string>): Promise<void> {
    fs.ensureDirSync(workDir);
    for (const [key, value] of Object.entries(files)) {
      fs.writeFileSync(`${workDir}/${key}`, value);
    }
  }

  static async buildIso(input: string, output: string): Promise<void> {
    const command = `mkisofs -output ${output} -volid cidata -joliet -rock ${input}`;
    await exec(command);
  }

  static async build(files: Record<string, string>, output: string): Promise<void> {
    const workDir = tmp.dirSync({ unsafeCleanup: true });
    await this.buildFiles(workDir.name, files);
    await this.buildIso(workDir.name, output);
    workDir.removeCallback();
  }
}
