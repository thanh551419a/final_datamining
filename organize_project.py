import os
import shutil

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Target directories relative to BASE_DIR
TARGETS = {
    "pipeline": os.path.join(BASE_DIR, "pipeline"),
    "data": os.path.join(BASE_DIR, "data"),
    "pictures": os.path.join(BASE_DIR, "pictures"),
    "utils": os.path.join(BASE_DIR, "utils"),
    "model_algorithms": os.path.join(BASE_DIR, "model_algorithms"),
    "model_system_train": os.path.join(BASE_DIR, "model_system", "train"),
    "model_system_test": os.path.join(BASE_DIR, "model_system", "test"),
    "model_system_artifacts": os.path.join(BASE_DIR, "model_system", "artifacts"),
}


def ensure_dirs():
    for p in TARGETS.values():
        os.makedirs(p, exist_ok=True)


def move_file(src_name, dest_dir):
    src_path = os.path.join(BASE_DIR, src_name)
    dest_path = os.path.join(dest_dir, src_name)
    # Overwrite if exists
    if os.path.exists(dest_path):
        os.remove(dest_path)
    shutil.move(src_path, dest_path)
    print(f"Moved: {src_name} → {os.path.relpath(dest_dir, BASE_DIR)}")


def main():
    ensure_dirs()

    pipeline_set = {n.lower() for n in [
        "merge_2_year.py", "drop_miss_rows.py", "drop_negative_quantity.py",
        "Create_RFM.py", "remove_outliner.py", "scaled_data.py"
    ]}

    utils_set = {n.lower() for n in [
        "CheckDuplicated.py", "checkNaN.py", "CheckOutliner.py", "Check_data_statistics.py",
        "Elbow_method.py", "silhouette_evaluate.py", "Houlsiette_k_value.py", "sihouette score.py"
    ]}

    algo_set = {n.lower() for n in ["kmeans_algorithm.py", "hierachical_cluster_algorithm.py"]}

    model_train_set = {"clean_data_for_train.py", "retrain_kmeans.py"}
    model_test_set = {"clean_data_for_test.py", "test_kmeans.py"}
    artifacts_set = {"kmeans_model.pkl", "scaler.pkl", "centroids.npy", "model_params.json"}

    for name in os.listdir(BASE_DIR):
        src = os.path.join(BASE_DIR, name)
        # Skip directories
        if os.path.isdir(src):
            continue
        # Skip this organizer script
        if name == os.path.basename(__file__):
            continue
        # Skip zip files
        if name.lower().endswith('.zip'):
            continue

        lower = name.lower()
        _, ext = os.path.splitext(name)

        try:
            # Data files
            if ext in ['.csv', '.xlsx']:
                move_file(name, TARGETS['data'])
            # Pictures
            elif ext in ['.png', '.jpg', '.jpeg']:
                move_file(name, TARGETS['pictures'])
            # Pipeline scripts
            elif lower in pipeline_set:
                move_file(name, TARGETS['pipeline'])
            # Utils scripts
            elif lower in utils_set:
                move_file(name, TARGETS['utils'])
            # Model algorithms
            elif lower in algo_set:
                move_file(name, TARGETS['model_algorithms'])
            # Model system train
            elif name in model_train_set:
                move_file(name, TARGETS['model_system_train'])
            # Model system test
            elif name in model_test_set:
                move_file(name, TARGETS['model_system_test'])
            # Artifacts
            elif name in artifacts_set:
                move_file(name, TARGETS['model_system_artifacts'])
            else:
                # leave other files in root
                continue
        except Exception as e:
            print(f"Error moving {name}: {e}")


if __name__ == '__main__':
    main()
