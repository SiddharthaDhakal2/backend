export class BaseRepository {
  constructor(model) { this.model = model; }
  find(filter = {}, options = {}) { return this.model.find(filter, null, options); }
  findById(id) { return this.model.findById(id); }
  create(data) { return this.model.create(data); }
  update(id, data) { return this.model.findByIdAndUpdate(id, data, { new: true, runValidators: true }); }
  delete(id) { return this.model.findByIdAndDelete(id); }
}
